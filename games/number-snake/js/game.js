// The play screen: the loop, the pupil's steering, the things on screen around the field, the cards (first
// hints, pause, second life, round end) and the question frame (handshake A with the review program).
import { CFG, makeWorld, step, radiusOf, ranking, placeOf, revive, rewardGrow, useAbility, usePower, pickBotSkins, SKIN_TIER, grow, scatter, addFood, lightUp, callFalcon } from './rules.js';
import { drawWorld, drawSnake, drawSkinPreview } from './art.js';
import { drawMapPreview } from './maps.js';
import { strewAt, riverPoint, solidsOf, ridgesOf, hillAt } from './land.js';
import { W, ar, fill } from './words.js';
import * as store from './store.js';
import { openHelp } from './help.js';
import { reportButton, quietFrame, afterReport } from './report.js';
import { play as sfx, unlock } from './sound.js';

const STEP = 1 / 60;
const TAU = Math.PI * 2;

const ICON = {
  magnet: '<svg viewBox="0 0 24 24"><path d="M5 3v9a7 7 0 0 0 14 0V3h-5v9a2 2 0 0 1-4 0V3z" fill="#e24b4b"/><path d="M5 3h5v3H5zM14 3h5v3h-5z" fill="#fff"/></svg>',
  turbo: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="#f7c531"/></svg>',
  // (the hold-to-speed button: two chevrons, so it does not look like the turbo ability, which keeps the lightning)
  boost: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffd23c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l7-6 7 6M5 20l7-6 7 6"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5z" fill="#4aa8f0"/></svg>',
  freeze: '<svg viewBox="0 0 24 24" fill="none" stroke="#8fd8ff" stroke-width="2.4" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/></svg>',
  double: '<svg viewBox="0 0 24 24"><text x="12" y="17" text-anchor="middle" font-size="14" font-weight="900" fill="#ffd23c">×٢</text></svg>',
};
// the bosses' powers (DESIGN §22): one sign each
/** A round badge for an icon: a coloured glossy disc with a white rim (CFG.POLISH: drawn, the same on every phone). */
const badge = (id, c1, c2, inner) =>
  `<svg class="sn-picon" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="pi-${id}" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs><circle cx="24" cy="24" r="22" fill="url(#pi-${id})" stroke="#fff" stroke-width="2.5"/><ellipse cx="20" cy="13" rx="11" ry="5" fill="#fff" opacity=".28"/>${inner}</svg>`;
// (the bosses' powers, the falcon, the light, a warning: drawn badges instead of emoji, which look different, and
// cheap, on every phone; CFG.POLISH false = the old emoji)
const DRAWN = {
  whirl: badge('whirl', '#8fe3ff', '#2a6fb0', '<path d="M12 15h24M15 21h18M18 27h12M20 33h8M22 38h4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>'),
  spiral: badge('spiral', '#ffe27a', '#c26a00', '<path d="M24 24c0-2 3-2 3 0 0 4-6 4-6 0 0-6 9-6 9 0 0 8-12 8-12 0 0-9 15-9 15 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
  wave: badge('wave', '#7fd6ff', '#1b5fa8', '<path d="M8 28c4-6 8-6 12 0s8 6 12 0 6-5 8-3" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M8 35c4-4 8-4 12 0s8 4 12 0" fill="none" stroke="#cfefff" stroke-width="2.6" stroke-linecap="round"/><path d="M14 22c2-7 10-9 14-5-5-1-8 2-8 5" fill="#fff"/>'),
  stars: badge('stars', '#b9a6ff', '#3a1f8a', '<path d="M10 36 26 20" stroke="#fff6b8" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M31 9l2.6 5.4 6 .9-4.3 4.2 1 5.9L31 22.6l-5.3 2.8 1-5.9-4.3-4.2 6-.9z" fill="#fff6b8"/><circle cx="14" cy="16" r="1.8" fill="#fff"/><circle cx="36" cy="33" r="1.5" fill="#fff"/>'),
  frost: badge('frost', '#e4f8ff', '#4aa3d6', '<g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M24 10v28M12 17l24 14M12 31l24-14"/><path d="M24 10l-3 3m3-3 3 3M24 38l-3-3m3 3 3-3" stroke-width="2.4"/></g>'),
  falcon: badge('falcon', '#9fe0ff', '#2f7fc0', '<path d="M24 30c-3-6-9-9-17-9 5 2 8 5 9 9 3-1 6-1 8 0zm0 0c3-6 9-9 17-9-5 2-8 5-9 9-3-1-6-1-8 0z" fill="#5a3d22"/><circle cx="24" cy="25" r="4" fill="#7a5a3a"/><circle cx="24" cy="20.5" r="3" fill="#f2ead8"/><path d="M24 22l-1.2 2h2.4z" fill="#f2b02c"/><path d="M21 33l3 5 3-5z" fill="#5a3d22"/>'),
  lit: badge('lit', '#fff2a8', '#e0a000', '<path d="M24 9a10 10 0 0 0-6 18c1 1 2 3 2 5h8c0-2 1-4 2-5a10 10 0 0 0-6-18z" fill="#fff"/><path d="M20 35h8M21 39h6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
  warn: badge('warn', '#ff9a8a', '#c0201a', '<path d="M24 10 39 36H9z" fill="#fff"/><path d="M24 19v8" stroke="#c0201a" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="31.5" r="2" fill="#c0201a"/>'),
};
const EMOJI = { whirl: '🌪️', spiral: '💫', wave: '🌊', stars: '🌠', frost: '❄️', falcon: '🦅', lit: '💡', warn: '⚠️' };
const PIC = CFG.POLISH ? DRAWN : EMOJI;
export const POWER_ICON = { whirl: PIC.whirl, spiral: PIC.spiral, wave: PIC.wave, stars: PIC.stars, frost: PIC.frost };

export function mountGame(root, { onExit, titans = false, giants = false }) {
  // (test switches: read only on a local page, see store.testParams)
  const params = store.testParams();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const skin = store.chosen('skin');
  const map = params.get('map') || store.chosen('map');
  // (the computer snakes wear every skin but the pupil's own and the bosses' prize skins)
  const skinIds = store.SKINS.filter((s) => !s.boss && s.id !== skin).map((s) => s.id);

  root.innerHTML = `
    <div class="sn-play">
      <canvas class="sn-canvas"></canvas>
      <div class="sn-list" aria-hidden="true"></div>
      <div class="sn-top">
        <div class="sn-len"><span>${W.length}</span><b data-len></b></div>
        <div class="sn-clock" data-clock></div>
      </div>
      <div class="sn-side">
        <canvas class="sn-map" width="168" height="168" aria-hidden="true"></canvas>
        <div class="sn-cup"><i><b></b></i></div>
        <button type="button" class="sn-btn sn-pause" data-pause aria-label="${W.paused}"><i></i><i></i></button>
        <button type="button" class="sn-btn sn-mute" data-mute aria-label="mute"></button>
      </div>
      <div class="sn-notes" role="status">
        <div class="sn-banner" hidden><b></b><span></span><i><u></u></i></div>
        <div class="sn-toast" hidden></div>
      </div>
      <div class="sn-mine" hidden><span>${W.yourNumber}</span><b></b></div>
      <div class="sn-abilities"></div>
      <div class="sn-hurt" aria-hidden="true"></div>
      <button type="button" class="sn-boost" aria-label="${W.ab.turbo}">${ICON.boost}</button>
      <div class="sn-count" hidden></div>
      <div class="sn-cardwrap" hidden><div class="sn-card"></div></div>
    </div>`;
  const $ = (sel) => root.querySelector(sel);
  const canvas = $('.sn-canvas');
  const ctx = canvas.getContext('2d');
  const font = getComputedStyle(document.body).fontFamily;

  let world = null;
  let me = null;
  let state = 'hints';
  let raf = 0;
  let last = performance.now();
  let time = 0;

  // (for tests only: ?fps=1 shows how fast the game draws on THIS device: frames a second now, the slowest
  // frame of the last second, and the lowest second since the round began; with the single-file copy's build)
  const meter = params.has('fps') ? document.createElement('div') : null;
  if (meter) {
    meter.className = 'sn-fps';
    $('.sn-play').appendChild(meter);
  }
  const fps = { n: 0, t: 0, worst: 0, low: 999 };
  function speedMeter(gap) {
    fps.n++;
    fps.t += gap;
    fps.worst = Math.max(fps.worst, gap);
    if (fps.t < 1000) return;
    const now = Math.round((fps.n * 1000) / fps.t);
    // (the first seconds of a round are not counted: the page is still settling)
    if (time > 4 && state === 'play') fps.low = Math.min(fps.low, now);
    const build = (window.__SNAKE_ONE && window.__SNAKE_ONE.build) || '';
    const low = fps.low < 999 ? fps.low : now;
    meter.textContent = `${now} fps · worst ${Math.round(fps.worst)} ms · lowest ${low} · ${world ? world.map : ''} ${canvas.width}×${canvas.height} ${build}`;
    fps.n = 0;
    fps.t = 0;
    fps.worst = 0;
  }
  let acc = 0;
  let hudIn = 0;
  let cam = { x: 0, y: 0, z: 1, W: 1, H: 1 };
  let particles = [];
  let abilities = store.getAbilities();
  let bank = store.getPlayBank();
  let bankSaveIn = 1;
  let bankUsed = 0; // (ms played since the last save)
  /** Take what he played out of the bank AS IT IS NOW: he may have earned more in the program's tab while this one was paused
   *  (24 Dec: the number kept here was written over it, and what he had earned was gone). */
  function saveBank() {
    if (bankUsed > 0) store.setPlayBank(store.getPlayBank() - bankUsed);
    bankUsed = 0;
    bank = store.getPlayBank();
  }
  let usedSecond = false;
  // closes the open question, if one is open (set by quiz())
  let closeQuiz = null;
  let roundKing = false;
  let roundRights = 0;
  let statsSaved = false;
  let savedKills = 0; // (what this round has already counted: it may be saved more than once)
  let savedKing = false;
  let openBefore = new Set(); // the skins and maps open when this round began (what opens in it is shown at the end)
  const openNow = () => {
    const s = store.stats();
    return new Set([...store.openIds(store.allSkins(s), s), ...store.openIds(store.MAPS, s).map((id) => `map:${id}`)]);
  };
  // the boss power he took into this round, and how many uses are left (one a round, one more per right answer)
  let power = null;
  let powerLeft = 0;
  // the screen shakes for a moment when his head is hurt
  let shakeT = 0;
  let toastT = 0;
  // (the message line: what waits, and the breath between two)
  let msgQ = [];
  let gapT = 0;
  let bannerT = 0;
  let mineCard = null;
  let film = null;
  let destroyed = false;
  const keys = new Set();
  const input = { stick: null, boostBtn: false, boostMouse: false };
  let aimed = false; // he chose a direction during the count

  /** Nothing stays pressed when the game stops: a mouse button, the Space key or the speed button let go over a question's frame never
   *  told the game, and the speed went on eating his length (24 Dec). A finger that is steering stays in the 3-2-1 count. */
  function letGo(keepStick) {
    input.boostBtn = input.boostMouse = false;
    keys.clear();
    if (!keepStick) input.stick = null;
    const b = root.querySelector('.sn-boost');
    if (b) b.classList.remove('on');
  }
  function setState(s) {
    state = s;
    if (s !== 'play') letGo(s === 'count');
    document.body.dataset.snake = s === 'play' || s === 'count' ? 'playing' : s === 'quiz' ? 'quiz' : s === 'over' ? 'menu' : 'paused';
  }

  function newRound() {
    world = makeWorld({
      seed: Number(params.get('seed')) || (Date.now() % 1e9),
      map,
      // (a Titans round: CFG.TITANS; for tests only: ?titans=1)
      titans: titans || params.has('titans'),
      // (a Giants round: CFG.GIANTS; for tests only: ?giants=1)
      giants: giants || params.has('giants'),
      grade: store.grade(),
      playerSkin: skin,
      // (plain skins often, dear ones seldom: CFG.SKIN_RARITY)
      botSkins: pickBotSkins(skinIds, CFG.BOTS),
      names: shuffled(W.rivals),
      // (for tests only: ?weak=0 leaves the pupil's weak lessons out of the number rain)
      weak: params.get('weak') === '0' ? null : store.weakLessons(),
      // which boss of this map comes: the one after those he has beaten (0 = the map's own first boss).
      // (for tests only: ?bossn=3 brings boss number 3)
      bossN: !CFG.BOSS_MORE ? 0 : params.has('bossn') ? Number(params.get('bossn')) || 0 : store.bossCount(map),
    });
    // (for tests only: ?event=rain|duel|runaway starts that event after a few seconds)
    const force = params.get('event');
    if (force) {
      world.eventOrder = [force];
      world.nextEventAt = 3;
    }
    me = world.snakes[0];
    me.name = W.you;
    // (Titans: he starts at the first rank; the first rumble comes a little later)
    rankAt = 0;
    rumbleIn = 3;
    giantTold = false;
    // (for tests only: ?try=boss|bounty|falcon starts the round with that thing a few seconds away)
    const tryIt = params.get('try');
    if (tryIt === 'boss') {
      grow(world, me, CFG.BOSS_AT + 20);
      world.bossFrom = 3;
      world.bountyAt = 1e9;
    } else if (tryIt === 'bounty') {
      grow(world, me, 190);
      world.bountyAt = 3;
      world.bossFrom = 1e9;
    } else if (tryIt === 'falcon') {
      callFalcon(world);
    }
    particles = [];
    usedSecond = false;
    roundKing = false;
    roundRights = 0;
    statsSaved = false;
    savedKills = 0;
    savedKing = false;
    titanRecord = false;
    openBefore = openNow();
    power = CFG.POWERS ? store.chosenPower() : null;
    powerLeft = power ? 1 : 0;
    shakeT = 0;
    acc = 0;
    cam.x = me.x;
    cam.y = me.y;
    bank = store.getPlayBank();
    hideCard();
    hideBanner();
    renderAbilities();
    store.noteDay();
  }
  function shuffled(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---------------------------------------------------------------- size and camera

  function resize() {
    const r = root.getBoundingClientRect();
    cam.W = Math.max(200, r.width);
    cam.H = Math.max(200, r.height);
    canvas.width = Math.round(cam.W * dpr);
    canvas.height = Math.round(cam.H * dpr);
  }
  function aimCamera(dt) {
    const r = radiusOf(me.L);
    const want = Math.min(cam.W, cam.H) / (560 + 12 * (r - 12));
    cam.z += (want - cam.z) * Math.min(1, dt * 2);
    if (me.alive) {
      cam.x = me.x;
      cam.y = me.y;
    }
  }

  // ---------------------------------------------------------------- steering (the same door a computer snake uses)

  function steer(dt) {
    if (!me.alive) return;
    const left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    const right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    if (left !== right) me.ta = me.a + (right ? 1.3 : -1.3);
    void dt;
    const keyBoost = keys.has(' ') || keys.has('ArrowUp') || keys.has('w') || keys.has('W');
    me.boost = input.boostBtn || input.boostMouse || keyBoost;
  }
  function onDown(e) {
    unlock();
    // (24 Dec) a finger put down during «٣ ، ٢ ، ١» steers from the first moment; it used to do nothing until it was lifted
    if (state !== 'play' && state !== 'count') return;
    if (e.pointerType === 'mouse') {
      input.boostMouse = state === 'play';
      aimMouse(e);
    } else if (!input.stick) {
      input.stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  }
  function onMove(e) {
    if ((state !== 'play' && state !== 'count') || !me.alive) return;
    if (e.pointerType === 'mouse') return aimMouse(e);
    const s = input.stick;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) return;
    me.ta = Math.atan2(dy, dx);
    aimed = true;
    // the stick's centre follows the finger, so a long drag never runs out of room
    if (d > 56) {
      s.x = e.clientX - (dx / d) * 56;
      s.y = e.clientY - (dy / d) * 56;
    }
    s.kx = dx / d;
    s.ky = dy / d;
  }
  function aimMouse(e) {
    const r = canvas.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) > 12) {
      me.ta = Math.atan2(dy, dx);
      aimed = true;
    }
  }
  function onUp(e) {
    if (e.pointerType === 'mouse') input.boostMouse = false;
    else if (input.stick && input.stick.id === e.pointerId) input.stick = null;
  }
  function onKey(e) {
    if (e.type === 'keydown') {
      keys.add(e.key);
      if (state === 'play') {
        const i = '12345'.indexOf(e.key);
        if (i >= 0) fire(store.ABILITIES[i]);
        if (e.key === 'q' || e.key === 'Q' || e.key === '6') firePower();
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') pause();
        if (e.key === ' ') e.preventDefault();
      }
    } else keys.delete(e.key);
  }

  // ---------------------------------------------------------------- abilities

  function renderAbilities() {
    const box = $('.sn-abilities');
    box.innerHTML = store.ABILITIES.filter((k) => abilities[k] > 0)
      .map((k) => `<button type="button" data-ab="${k}" aria-label="${W.ab[k]}">${ICON[k]}<em>${ar(abilities[k])}</em></button>`)
      .join('');
    // the boss power: a bigger gold button, dim when used up
    if (power) box.insertAdjacentHTML('afterbegin', `<button type="button" class="sn-pw${powerLeft > 0 ? '' : ' is-empty'}" data-pw="${power}" aria-label="${W.pw[power]}"><span>${POWER_ICON[power]}</span><em>${ar(powerLeft)}</em></button>`);
  }
  function firePower() {
    if (state !== 'play' || !me.alive || !power || powerLeft <= 0) return;
    if (!usePower(world, me, power)) return;
    powerLeft -= 1;
    renderAbilities();
    toast(W.pw[power], 'good');
  }
  /** His head was hurt: the edges of the screen flash red, the screen shakes, the phone buzzes. */
  function hurtShow() {
    if (!CFG.HIT_CLEAR) return;
    const el = $('.sn-hurt');
    el.classList.remove('is-on');
    void el.offsetWidth;
    el.classList.add('is-on');
    shakeT = 0.45;
    try {
      // (only once he has touched the page: a browser refuses it before)
      if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(140);
    } catch {
      // (no buzzing here)
    }
  }
  function fire(kind) {
    if (state !== 'play' || !me.alive || !(abilities[kind] > 0)) return;
    if (!useAbility(world, me, kind)) return;
    abilities[kind] -= 1;
    store.setAbilities(abilities);
    store.count('used');
    renderAbilities();
    toast(W.ab[kind], 'good');
  }

  // ---------------------------------------------------------------- what the rules reported this step

  function notes() {
    const list = world.notes;
    world.notes = [];
    // Every note of the step is heard first (so an event's end is never lost behind a question); what stops
    // the play (the round's end, the pupil's fall, a question) is done once, after the list.
    let then = null;
    const rank = { over: 3, died: 2, oasis: 1, runaway: 1, chest: 1 };
    const stop = (what) => {
      if (!then || rank[what] > rank[then]) then = what;
    };
    for (const n of list) {
      if (n.type === 'eat') {
        sfx(n.big ? 'big' : 'eat');
        if (n.v >= 2) float(`+${ar(n.v)}`, n.x, n.y, '#fff7c2', 22);
      } else if (n.type === 'die') {
        burst(n.x, n.y, n.id === 0 ? '#ff5a5a' : '#ffe9a8', 22);
        if (n.id === 0) {
          sfx('die');
          stop('died');
        } else if (n.by === 0 && !n.boss) {
          sfx('kill');
          toast(fill(W.ate, { name: world.snakes[n.id].name }), 'good');
        }
      } else if (n.type === 'boss') {
        // the boss of the map: a warning, then it comes for the pupil alone
        if (n.phase === 'warn') {
          sfx('storm');
          banner(W.bossWarn, '', false, CFG.BOSS_WARN + 1, 'boss');
        } else {
          world.boss.snake.name = W.bossName;
          sfx('event');
          banner(W.bossRun, fill(W.bossRule, { n: ar(world.boss.snake.heartsMax) }) + (CFG.HIT_CLEAR ? `\n${W.bossGuard}` : ''), true, 0, 'boss');
          burst(n.x, n.y, '#ff5a5a', 30);
        }
      } else if (n.type === 'lizard') {
        // he has caught a dhub lizard (LAND.CATCH_LIZARDS)
        sfx('big');
        burst(n.x, n.y, '#b99554', 18);
        float(`+${ar(n.v)}`, n.x, n.y - 30, '#ffe9a8', 26);
      } else if (n.type === 'falconGrab') {
        // the falcon has the food in its feet: a sparkle where it was
        burst(n.x, n.y, '#ffd23c', n.big ? 16 : 10);
      } else if (n.type === 'falconLand') {
        burst(n.x, n.y, '#ffe9a8', 12);
      } else if (n.type === 'falconHunt') {
        sfx('event');
      } else if (n.type === 'falconPeck') {
        // a strike: feathers and a flash on the snake it hunts
        sfx(n.kill ? 'kill' : 'eat');
        burst(n.x, n.y, n.kill ? '#ff3b4e' : '#ffffff', n.kill ? 26 : 8);
        if (n.take) float(`-${ar(n.take)}`, n.x, n.y - 24, '#ffb3b3', 18);
      } else if (n.type === 'falconDeter') {
        // it struck a snake coming for him: a gold ring bursts round that snake's head, and it turns away
        burst(n.x, n.y, '#ffd23c', 18);
      } else if (n.type === 'falconGive') {
        // his falcon has brought him food
        sfx('eat');
        float(`+${ar(n.v)}`, n.x, n.y - 30, '#ffe9a8', 24);
      } else if (n.type === 'bossHit') {
        // the boss met his body: one of its hearts is gone
        sfx('kill');
        burst(n.x, n.y, '#ff3b4e', 26);
      } else if (n.type === 'bossStage') {
        // the next stage of the fight: it roars
        sfx('storm');
        sfx('big');
        burst(n.x, n.y, n.stage === 3 ? '#fff2a8' : '#ff8a1f', 40);
        toast(fill(W.bossStage, { n: ar(n.stage) }), 'bad', 2.2);
      } else if (n.type === 'bossAim' || n.type === 'bossUnder') {
        sfx('storm');
        if (n.type === 'bossUnder') burst(n.x, n.y, '#8a6a44', 26);
      } else if (n.type === 'bossErupt') {
        // it comes up out of the ground
        sfx('big');
        burst(n.x, n.y, '#8a6a44', 44);
        burst(n.x, n.y, '#ff5a5a', 16);
      } else if (n.type === 'bossCrash') {
        // it dashed into something solid: dizzy
        sfx('kill');
        burst(n.x, n.y, '#ffffff', 30);
      } else if (n.type === 'bossShot') {
        sfx('big');
      } else if (n.type === 'frozen') {
        if (!n.them) hurtShow();
        sfx('wrong');
        burst(n.x, n.y, '#bfe9ff', 24);
      } else if (n.type === 'shotBlock') {
        // venom stopped by a body (his armour): a grey spark and a little shield
        burst(n.x, n.y, '#e8eef5', 10);
        float('🛡️', n.x, n.y - 16, '#ffffff', 22);
      } else if (n.type === 'power') {
        sfx('big');
        burst(n.x, n.y, '#ffd23c', 30);
      } else if (n.type === 'powerHit') {
        // his power caught a computer snake: what it lost
        sfx('kill');
        burst(n.x, n.y, '#ffd23c', 20);
        float(`-${ar(n.lose)}`, n.x, n.y - 30, '#ffd23c', 34);
      } else if (n.type === 'starFall') {
        sfx('big');
        burst(n.x, n.y, '#fff2a8', 26);
      } else if (n.type === 'shotEnd') {
        burst(n.x, n.y, '#8dff3a', 6);
      } else if (n.type === 'venom') {
        // its venom hit his head: a share of his length is gone
        sfx('wrong');
        burst(n.x, n.y, '#8dff3a', 22);
        burst(n.x, n.y, '#ff3b4e', 18);
        float(`-${ar(n.lose)}`, n.x, n.y - 30, '#ff8a8a', CFG.HIT_CLEAR ? 52 : 34);
        hurtShow();
      } else if (n.type === 'bossDash') {
        sfx('big');
      } else if (n.type === 'bossEnd') {
        hideBanner();
        if (n.result === 'defeat') {
          // the boss crashed: its skin is won (the first time on this map)
          // (n.skin = the look it wore, n.n = which boss of the map it was)
          // (a boss beaten by the self-playing demo is nobody's win)
          const real = !window.__snakeDemoOn;
          const first = real && store.bossCount(map) <= (n.n || 0);
          if (real) store.noteBoss(map, n.n || 0);
          sfx('king');
          burst(n.x, n.y, '#ffd23c', 40);
          toast(W.bossWin + (first ? `<br>${fill(W.bossSkin, { skin: store.skinName(n.skin) })}` : ''), 'reward', 4.5);
        } else if (n.result === 'survive') {
          sfx('right');
          burst(n.x, n.y, '#ffffff', 24);
          toast(W.bossSurvive, 'good');
          float(`+${ar(n.prize)}`, me.x, me.y - 40, '#9dff8a', 40);
        } else if (n.result === 'lost') burst(n.x, n.y, '#ff5a5a', 24);
      } else if (n.type === 'bounty') {
        // a price on a snake's head
        if (n.id === 0) {
          sfx('storm');
          toast(W.bountyMe, 'bad');
        } else {
          sfx('event');
          toast(fill(W.bountyOn, { name: world.snakes[n.id].name }), 'plain');
        }
      } else if (n.type === 'bountyEnd') {
        if (n.by === 0) {
          store.count('bounties');
          sfx('king');
          toast(n.result === 'kept' ? W.bountyKept : W.bountyWon, 'good');
          float(`+${ar(n.value)}`, me.x, me.y - 40, '#ffd23c', 44);
          burst(me.x, me.y, '#ffd23c', 26);
        }
      } else if (n.type === 'oasis') {
        stop('oasis');
      } else if (n.type === 'caught') {
        stop('runaway');
      } else if (n.type === 'chest') {
        stop('chest');
      } else if (n.type === 'tide') {
        // the beach: the sea is coming / it has left its pearls (and a chest)
        if (n.phase === 'warn') {
          sfx('storm');
          toast(W.tideWarn, 'bad');
        } else if (n.phase === 'fall') {
          sfx('event');
          toast(W.tidePearls, 'good');
        }
      } else if (n.type === 'star') {
        sfx('event');
        toast(W.starFalls, 'plain');
      } else if (n.type === 'shake') {
        // a tree was bumped: leaves fly, food falls
        if (n.id === 0) sfx('eat');
        burst(n.x, n.y - 60, n.kind === 'pine' ? '#2f7a50' : '#7fae4a', 14);
      } else if (n.type === 'smash') {
        // a jar, a sand tower or a snowman was run through
        if (n.id === 0) sfx('big');
        burst(n.x, n.y, n.kind === 'jar' ? '#c9793f' : n.kind === 'tower' ? '#e3c283' : '#ffffff', 26);
      } else if (n.type === 'starLand') {
        sfx('big');
        burst(n.x, n.y, '#bfeaff', 26);
      } else if (n.type === 'light') {
        sfx('king');
      } else if (n.type === 'event') {
        sfx('event');
        if (n.kind === 'rain') banner(W.rain, n.title, true);
        else if (n.kind === 'duel') banner(W.duel, W.duelRule, true);
        else {
          // (his first few golden dhubs: how to catch it, under the title: CFG.DHUB_HINT)
          banner(W.runaway, store.dhubSeen() < CFG.DHUB_HINT ? W.runawayHint : '', true);
          store.noteDhubSeen();
        }
      } else if (n.type === 'eventEnd') {
        hideBanner();
      } else if (n.type === 'fruit') {
        if (n.id === 0) {
          if (n.ok) {
            sfx('fruitOk');
            float(`+${ar(10)}`, n.x, n.y, '#9dff8a', 34);
            store.count('rainRight');
          } else {
            sfx('fruitBad');
            float(`−${ar(5)}`, n.x, n.y, '#ff6b6b', 34);
            toast(n.why, 'bad');
          }
        } else if (!n.ok) float(`−${ar(5)}`, n.x, n.y, '#ff9b9b', 20);
      } else if (n.type === 'bite') {
        if (n.win === 0 || n.lose === 0) {
          const won = n.win === 0;
          sfx(won ? 'bite' : 'bitten');
          toast(fill(W.bigger, { a: n.big.html, b: n.small.html }), won ? 'good' : 'bad');
          float(`${won ? '+' : '−'}${ar(n.take)}`, me.x, me.y - 30, won ? '#9dff8a' : '#ff6b6b', 34);
          if (won) store.count('duelBites');
        }
      } else if (n.type === 'equal') {
        if (n.s === 0 || n.o === 0) toast(W.equal, 'plain');
      } else if (n.type === 'king') {
        roundKing = true;
        sfx('king');
        toast(W.youKing, 'good');
      } else if (n.type === 'storm') {
        sfx('storm');
        banner(W.storm, '', false, 5);
      } else if (n.type === 'real') {
        // the second chance has stopped pulsing: he is real again
        if (n.id === 0) {
          sfx('ability');
          burst(n.x, n.y, '#ffffff', 18);
        }
      } else if (n.type === 'ability') {
        sfx('ability');
      } else if (n.type === 'over') {
        stop('over');
      }
    }
    if (then === 'over') endRound();
    else if (then === 'died') playerDied();
    else if (then) quiz(then);
  }

  function float(text, x, y, colour, size) {
    particles.push({ text, x, y, vx: 0, vy: -46, life: 1.1, max: 1.1, colour, size });
  }
  function burst(x, y, colour, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = 60 + Math.random() * 220;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, max: 0.7, colour, size: 3 + Math.random() * 5 });
    }
  }
  function drawParticles(c) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    for (const p of particles) {
      c.globalAlpha = Math.max(0, p.life / p.max);
      if (p.text) {
        c.font = `900 ${p.size / cam.z}px ${font}`;
        c.lineJoin = 'round';
        c.lineWidth = 5 / cam.z;
        c.strokeStyle = 'rgba(30,20,50,.8)';
        c.strokeText(p.text, p.x, p.y);
        c.fillStyle = p.colour;
        c.fillText(p.text, p.x, p.y);
      } else {
        c.fillStyle = p.colour;
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- words over the field

  /** Put a message on the line (CFG.ONE_AT_A_TIME): one shows at a time, each for its own seconds. A warning
   *  ('bad') goes to the front and cuts the one showing short; an old message nobody got to is dropped. */
  function toast(html, kind, secs = 2.6) {
    if (!CFG.ONE_AT_A_TIME) return showToast(html, kind, secs);
    const showing = toastT > 0 && $('.sn-toast').innerHTML === html;
    if (showing || msgQ.some((m) => m.html === html)) return;
    const m = { html, kind, secs, at: time };
    if (kind === 'bad' || kind === 'warn') {
      msgQ.unshift(m);
      // (a fall cuts the message showing short; a warning lets it finish, it is next in line)
      if (kind === 'bad' && toastT > 0.4) toastT = 0.4;
    } else msgQ.push(m);
  }
  function showToast(html, kind, secs) {
    const el = $('.sn-toast');
    el.innerHTML = html;
    el.dataset.kind = kind || 'plain';
    el.hidden = false;
    // (the pop plays again for each new message)
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    toastT = secs;
  }
  /** After a quiz: the swell first with nothing over it, then each card on its own, then `then`. */
  function rewardRun(wait, cards, then) {
    setState('count');
    msgQ = [];
    toastT = 0;
    $('.sn-toast').hidden = true;
    let i = 0;
    const next = () => {
      if (destroyed) return;
      if (i >= cards.length) return then();
      const c = cards[i++];
      showToast(c.html, c.kind, c.s || CFG.REWARD_CARD_S);
      setTimeout(next, ((c.s || CFG.REWARD_CARD_S) + 0.25) * 1000);
    };
    setTimeout(next, wait * 1000);
  }
  // ---- Titans: the ranks he climbs (CFG.TITAN_RANKS), and a giant's rumble when one is near
  let rankAt = 0;
  let rumbleIn = 0;
  let giantTold = false;
  /** The rank (0 to 5) a length has reached (CFG.TITAN_RANKS). */
  function rankOf(L) {
    const R = CFG.TITAN_RANKS;
    let k = 0;
    while (k + 1 < R.length && L >= R[k + 1]) k++;
    return k;
  }
  function titanTick(dt) {
    if (!me.alive) return;
    const R = CFG.TITAN_RANKS;
    const k = rankOf(me.L);
    if (k > rankAt) {
      // a new rank: he swells, a bright chord, and its own card (never lower again this round)
      rankAt = k;
      me.growT = CFG.GROW_S;
      sfx('rank');
      toast(card(k === R.length - 1 ? '👑' : '⬆️', fill(W.rankUp, { rank: W.ranks[k] })).html, 'reward', 2.6);
    }
    if ((rumbleIn -= dt) > 0) return;
    // a giant (much wider than he is) close by: the ground shakes and rumbles
    const mr = radiusOf(me.L);
    const g = world.snakes.find((o) => o.alive && o !== me && radiusOf(o.L) > Math.max(45, mr * 2.5) && Math.hypot(o.x - me.x, o.y - me.y) < 700);
    if (!g) return;
    rumbleIn = 5;
    shakeT = Math.max(shakeT, 0.3);
    sfx('rumble');
    // (the words only the first time in a round)
    if (!giantTold) {
      giantTold = true;
      toast(card(PIC.warn, W.giantNear).html, 'warn', 2);
    }
  }
  /** A reward card: a big picture over its words. */
  function card(icon, text, kind = 'reward') {
    return { html: `<i class="sn-toast-icon">${icon}</i><span>${text}</span>`, kind };
  }
  function banner(title, rule, timed, seconds = 0, kind = '') {
    const el = $('.sn-banner');
    el.dataset.kind = kind;
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = rule;
    el.querySelector('span').hidden = !rule;
    el.querySelector('i').hidden = !timed;
    el.hidden = false;
    el.dataset.timed = timed ? '1' : '';
    bannerT = seconds;
  }
  function hideBanner() {
    $('.sn-banner').hidden = true;
    $('.sn-mine').hidden = true;
    mineCard = null;
    bannerT = 0;
  }

  /** «انتبه! حافّة الميدان» when he is heading out of the field (the help promised it and nothing said it: 24 Dec). */
  let edgeAt = -99;
  function edgeWatch() {
    if (!me.alive || state !== 'play' || time - edgeAt < 8) return;
    const d = Math.hypot(me.x, me.y);
    if (d < world.R - 260 || (me.x * Math.cos(me.a) + me.y * Math.sin(me.a)) / (d || 1) < 0.35) return;
    edgeAt = time;
    toast(W.edge, 'warn', 1.6);
  }
  function hud(dt) {
    if (toastT > 0 && (toastT -= dt) <= 0) {
      $('.sn-toast').hidden = true;
      // (a short breath between two messages)
      gapT = 0.3;
    } else if (toastT <= 0 && msgQ.length && state === 'play' && (gapT -= dt) <= 0) {
      // the next message on the line (a common one that waited over 6 s is old news)
      while (msgQ.length && msgQ[0].kind !== 'bad' && msgQ[0].kind !== 'warn' && msgQ[0].kind !== 'reward' && time - msgQ[0].at > 6) msgQ.shift();
      const m = msgQ.shift();
      if (m) showToast(m.html, m.kind, m.secs);
    }
    if (bannerT > 0 && (bannerT -= dt) <= 0) $('.sn-banner').hidden = true;
    const ev = world.event;
    // (the boss's attack: the bar is the time still to live through)
    if (world.boss && world.boss.phase === 'run') $('.sn-banner u').style.width = `${Math.max(0, (world.boss.until - world.t) / CFG.BOSS_S) * 100}%`;
    if (ev) {
      const bar = $('.sn-banner u');
      bar.style.width = `${ev.phase === 'run' ? Math.max(0, 1 - ev.clock / ev.length) * 100 : 100}%`;
      // the pupil's own duel number, big, at the bottom
      if (ev.type === 'duel' && me.card !== mineCard) {
        mineCard = me.card;
        const el = $('.sn-mine');
        el.hidden = !mineCard;
        if (mineCard) el.querySelector('b').innerHTML = mineCard.html;
      }
    }
    if ((hudIn -= dt) > 0) return;
    hudIn = 0.25;
    edgeWatch();
    $('[data-len]').textContent = ar(me.alive ? me.L : 0);
    const left = Math.max(0, Math.ceil(CFG.ROUND - world.t));
    $('[data-clock]').textContent = `${ar(Math.floor(left / 60))}:${ar(String(left % 60).padStart(2, '0'))}`;
    $('[data-clock]').classList.toggle('is-late', left <= CFG.STORM);

    const rank = ranking(world);
    const rows = rank.slice(0, 5);
    const mine = rank.indexOf(me);
    if (mine >= 5) rows.push(me);
    $('.sn-list').innerHTML = rows
      .map((s) => {
        const place = rank.indexOf(s) + 1;
        return `<div class="${s === me ? 'me' : ''}${place === 1 ? ' king' : ''}"><i>${ar(place)}</i><span>${s.name}</span><b>${ar(s.alive ? s.L : 0)}</b></div>`;
      })
      .join('');

    const unlimited = store.isUnlimited();
    const cup = $('.sn-cup');
    cup.style.setProperty('--level', String(unlimited ? 1 : bank / store.PLAY_FULL));
    cup.classList.toggle('is-unlimited', unlimited);
    cup.classList.toggle('is-low', !unlimited && bank < 60000);
    drawMiniMap(rank[0]);
    for (const b of root.querySelectorAll('[data-ab]')) {
      const k = b.dataset.ab;
      const on = k === 'shield' ? me.shieldT > 0 : k === 'freeze' ? false : me.fx[k] > 0;
      b.classList.toggle('on', on);
    }
  }

  function drawMiniMap(king) {
    const c = $('.sn-map');
    const g = c.getContext('2d');
    const S = c.width;
    const k = (S / 2 - 6) / CFG.R;
    g.clearRect(0, 0, S, S);
    g.save();
    g.translate(S / 2, S / 2);
    g.fillStyle = 'rgba(20,16,40,.55)';
    g.beginPath();
    g.arc(0, 0, CFG.R * k + 4, 0, TAU);
    g.fill();
    if (world.R < CFG.R) {
      g.strokeStyle = '#ffb347';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, world.R * k, 0, TAU);
      g.stroke();
    }
    for (const s of world.snakes) {
      if (!s.alive || s === me) continue;
      g.fillStyle = s.boss ? '#ff3030' : s === king ? '#ffd23c' : 'rgba(255,255,255,.55)';
      g.beginPath();
      g.arc(s.x * k, s.y * k, s.boss ? 7 + Math.sin(time * 8) * 1.5 : s === king ? 6 : 3.5, 0, TAU);
      g.fill();
      if (world.bounty && world.bounty.id === s.id) {
        // (a price on its head: a gold ring)
        g.strokeStyle = '#ffd23c';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(s.x * k, s.y * k, 9 + Math.sin(time * 6) * 1.5, 0, TAU);
        g.stroke();
      }
    }
    for (const o of world.oases) {
      const pulse = 7 + Math.sin(time * 5) * 2;
      g.fillStyle = '#ffe14a';
      g.strokeStyle = '#7a4b00';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(o.x * k, o.y * k, pulse, 0, TAU);
      g.fill();
      g.stroke();
    }
    if (world.runaway) {
      g.fillStyle = '#ff9d2e';
      g.beginPath();
      g.arc(world.runaway.x * k, world.runaway.y * k, 6, 0, TAU);
      g.fill();
    }
    if (me.alive) {
      g.fillStyle = '#5cf06a';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(me.x * k, me.y * k, 7, 0, TAU);
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  // ---------------------------------------------------------------- the cards

  function showCard(html) {
    $('.sn-card').innerHTML = html;
    $('.sn-cardwrap').hidden = false;
  }
  function hideCard() {
    $('.sn-cardwrap').hidden = true;
    $('.sn-card').innerHTML = '';
  }

  function pause() {
    if (state !== 'play') return;
    setState('pause');
    const none = store.ABILITIES.every((k) => !(abilities[k] > 0));
    showCard(`<h2>${W.paused}</h2><p>${W.pausedText}</p>${none ? `<p class="sn-small">${W.noAbilities}</p>` : ''}
      <div class="sn-btns"><button type="button" class="sn-main" data-resume>${W.resume}</button>${CFG.HELP ? `<button type="button" data-help>${W.helpBtn}</button>` : ''}<button type="button" data-exit>${W.exit}</button></div>`);
  }
  function resume() {
    hideCard();
    last = performance.now();
    setState('play');
  }

  /** The first round on this device: three short films, each with its one line under it. */
  function showHints() {
    setState('hints');
    showCard(`<canvas class="sn-hintfilm" width="560" height="300"></canvas>
      <ol class="sn-hints"><li>${W.hintSteer}</li><li>${W.hintBody}</li><li>${W.hintBoost}</li></ol>
      <div class="sn-btns"><button type="button" class="sn-main" data-start>${W.play}</button></div>`);
  }
  function drawHintFilm() {
    const c = $('.sn-hintfilm');
    if (!c) return;
    const g = c.getContext('2d');
    const scene = Math.floor(time / 3.2) % 3;
    const u = (time % 3.2) / 3.2;
    const lis = root.querySelectorAll('.sn-hints li');
    lis.forEach((li, i) => li.classList.toggle('on', i === scene));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#e9cb8d';
    g.fillRect(0, 0, c.width, c.height);
    g.setTransform(2, 0, 0, 2, c.width / 2, c.height / 2);
    const fake = (x, y, a, len, skinId, trail) => {
      const pts = [];
      for (let i = 1; i <= len; i++) pts.push(trail(i));
      return { x, y, a, ta: a, L: 30, pts, skin: skinId, id: 3, slowT: 0, shieldT: 0, moving: 0 };
    };
    if (scene === 0) {
      // the finger draws a circle; the snake follows it
      const at = (tt) => ({ x: Math.cos(tt) * 70, y: Math.sin(tt) * 34 - 8 });
      const tt = u * TAU;
      const p = at(tt);
      const q = at(tt + 0.05);
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      drawSnake(g, fake(p.x, p.y, a, 22, 'sand', (i) => at(tt - i * 0.07)), time, { z: 2 });
      g.strokeStyle = 'rgba(40,30,70,.5)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 52, 16, 0, TAU);
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.beginPath();
      g.arc(Math.cos(a) * 11, 52 + Math.sin(a) * 11, 8, 0, TAU);
      g.fill();
      g.stroke();
    } else if (scene === 1) {
      // a head runs into another body
      const hx = -110 + Math.min(u, 0.62) * 170;
      drawSnake(g, fake(14, -62, -Math.PI / 2, 22, 'coral', (i) => ({ x: 14, y: -62 + i * 6 })), time, { z: 2 });
      drawSnake(g, fake(hx, 0, 0, 14, 'sand', (i) => ({ x: hx - i * 6, y: 0 })), time, { z: 2 });
      if (u > 0.62) {
        g.strokeStyle = '#e02a2a';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-14, -18);
        g.lineTo(18, 18);
        g.moveTo(18, -18);
        g.lineTo(-14, 18);
        g.stroke();
      }
    } else {
      // the boost: faster, and shorter
      const fast = u > 0.4;
      const hx = -120 + (fast ? 0.4 * 90 + (u - 0.4) * 300 : u * 90);
      const len = fast ? Math.max(8, Math.round(22 - (u - 0.4) * 22)) : 22;
      const s = fake(hx, -6, 0, len, 'sand', (i) => ({ x: hx - i * 6, y: -6 }));
      s.moving = fast ? 999 : 0;
      drawSnake(g, s, time, { z: 2 });
      g.fillStyle = fast ? '#f7c531' : 'rgba(40,30,70,.35)';
      g.beginPath();
      g.arc(104, 44, fast ? 15 : 18, 0, TAU);
      g.fill();
    }
  }

  // ---------------------------------------------------------------- what an ability does (a film, once each)

  /** The first ability the pupil owns whose film has not been shown yet. */
  function unseenAbility() {
    if (!CFG.ABILITY_FILMS || params.has('nohints')) return null;
    return store.ABILITIES.find((k) => abilities[k] > 0 && !store.abilityFilmSeen(k)) || null;
  }
  /** Into play. Before it, at most one film: an ability the pupil owns and has never been shown. */
  function begin(withFilm) {
    const k = withFilm ? unseenAbility() : null;
    if (k) return showAbilityFilm(k, () => begin(false));
    last = performance.now();
    return setState('play');
  }
  /**
   * See before read: a small silent scene of the REAL rules with that ability switched on, under it the
   * ability's own button picture and its name. The pupil closes it himself; then `then` runs.
   */
  function showAbilityFilm(kind, then) {
    setState('abfilm');
    film = { kind, then, w: null, acc: 0, floats: [], cam: { x: 0, y: 0, z: 0.5, W: 280, H: 150 }, useIn: 1, aim: null, aimT: 0 };
    newFilmWorld();
    showCard(`<canvas class="sn-hintfilm sn-abfilm" width="560" height="300"></canvas>
      <h2 class="sn-abname">${ICON[kind]}<span>${W.ab[kind]}</span></h2>
      <div class="sn-btns"><button type="button" class="sn-main" data-abok>${W.resume}</button></div>`);
  }
  function newFilmWorld() {
    const w = makeWorld({ seed: 11 + Math.floor(Math.random() * 1e6), map, attract: true, botSkins: shuffled(skinIds), names: [], grade: store.grade() });
    w.nextEventAt = 1e9;
    scatter(w, 560, (s) => (s.id === 0 ? 45 : 30 + Math.floor(Math.random() * 60)));
    const s = w.snakes[0];
    s.skin = skin;
    s.kind = 'grazer';
    // (the shield film steers its snake itself, straight through the bodies)
    if (film.kind === 'shield') s.bot = false;
    // more food than usual, so the magnet and the double have something to show
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * TAU;
      const d = Math.sqrt(Math.random()) * 520;
      addFood(w, { x: Math.cos(a) * d, y: Math.sin(a) * d }, 1);
    }
    film.w = w;
    film.floats = [];
    film.aim = null;
    film.cam.x = s.x;
    film.cam.y = s.y;
  }
  function drawAbilityFilm(dt) {
    const c = $('.sn-abfilm');
    if (!c || !film) return;
    const k = film.kind;
    film.acc += dt;
    while (film.acc >= STEP) {
      film.acc -= STEP;
      const w = film.w;
      const s = w.snakes[0];
      if (!s.alive) {
        newFilmWorld();
        continue;
      }
      if (k === 'magnet' || k === 'turbo' || k === 'double') s.fx[k] = 1;
      else if (k === 'shield') {
        s.shieldT = 1;
        // it heads for the middle of the nearest body and goes through it; then for the next one
        if ((film.aimT -= STEP) <= 0 || !film.aim || !film.aim.alive) {
          film.aimT = 2.6;
          const old = film.aim;
          film.aim = w.snakes.filter((o) => o !== s && o.alive && o !== old).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0] || null;
        }
        const o = film.aim;
        const p = o ? o.pts[Math.floor(o.pts.length / 2)] || o : null;
        if (p) s.ta = Math.atan2(p.y - s.y, p.x - s.x);
        if (Math.hypot(s.x, s.y) > w.R - 150) s.ta = Math.atan2(-s.y, -s.x);
      } else if ((film.useIn -= STEP) <= 0) {
        // freeze: four seconds of crawling rivals, then a moment of normal speed, again and again
        film.useIn = 5.5;
        useAbility(w, s, 'freeze');
      }
      const before = s.L;
      step(w, STEP);
      w.notes = [];
      if (k === 'double' && s.L > before) film.floats.push({ x: s.x, y: s.y - 26, text: `+${ar(s.L - before)}`, life: 0.9 });
    }
    const g = c.getContext('2d');
    const s = film.w.snakes[0];
    const fc = film.cam;
    fc.x += (s.x - fc.x) * Math.min(1, dt * 4);
    fc.y += (s.y - fc.y) * Math.min(1, dt * 4);
    drawWorld(g, film.w, fc, 2, { t: time, me: s, font, kingId: -1 });
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 19px ${font}`;
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(70,45,10,.85)';
    g.fillStyle = '#fff7c2';
    for (const f of film.floats) {
      f.life -= dt;
      f.y -= 44 * dt;
      g.globalAlpha = Math.max(0, Math.min(1, f.life / 0.5));
      const sx = (f.x - fc.x) * fc.z + fc.W / 2;
      const sy = (f.y - fc.y) * fc.z + fc.H / 2;
      g.strokeText(f.text, sx, sy);
      g.fillText(f.text, sx, sy);
    }
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    film.floats = film.floats.filter((f) => f.life > 0);
  }

  function playerDied() {
    input.stick = null;
    if (usedSecond) return endRound();
    setState('second');
    showCard(`<h2>${W.second}</h2><p>${W.secondText}</p>
      <div class="sn-btns"><button type="button" class="sn-main" data-second>${W.answer}</button><button type="button" data-end>${W.endRound}</button></div>`);
  }

  /** Keep what this round has reached. It may be called many times (when the page is hidden or left, and at the end): only what is NEW
   *  is counted. (24 Dec: it was kept only at the end or by «خروج», so the program's back button or a closed tab lost the round.) */
  function saveStats(wholeRound) {
    if (statsSaved) return;
    if (wholeRound) {
      statsSaved = true;
      store.count('rounds');
    }
    // (a Titans round keeps its own records: its length and swallowed snakes do not open skins: CFG.TITAN_OWN_BEST)
    if (world.titans && CFG.TITAN_OWN_BEST) {
      // (from his longest length too, so a rank reached in his very last moment is not missed)
      rankAt = Math.max(rankAt, rankOf(me.maxL));
      titanRecord = store.noteTitans(rankAt, me.maxL) || titanRecord;
      if (roundKing && !savedKing) store.count('king');
      savedKing = roundKing;
      return;
    }
    if (me.kills > savedKills) store.count('kills', me.kills - savedKills);
    savedKills = Math.max(savedKills, me.kills);
    // (a Giants round: its own longest length, and towards the skins only up to the normal cap: CFG.GIANTS)
    if (world.giants) store.noteGiants(me.maxL);
    store.noteBest(Math.min(me.maxL, CFG.MAXLEN));
    if (roundKing && !savedKing) store.count('king');
    savedKing = roundKing;
  }
  /** The page is hidden or left in the middle of a round: keep the play time and the round's gains. */
  function saveNow() {
    if (!world || world.attract) return;
    saveBank();
    saveStats(false);
  }

  // (true when this Titans round reached a rank higher than any before)
  let titanRecord = false;
  /** The Titans score board: the ladder of ranks, those reached this round lit, the best ever marked ★. */
  function titanBoard() {
    const best = store.titansBest().rank;
    const rungs = W.ranks
      .map((name, k) => `<li class="${k <= rankAt ? 'on' : ''}${k === rankAt ? ' top' : ''}">${k === best ? '<i>★</i>' : ''}${name}</li>`)
      .reverse()
      .join('');
    return `<div class="sn-ladder"><b>${fill(W.titanTop, { rank: W.ranks[rankAt] })}</b>${titanRecord ? `<em>${W.titanNewBest}</em>` : ''}<ol>${rungs}</ol></div>`;
  }
  function endRound() {
    const place = placeOf(world, me);
    saveStats(true);
    saveBank();
    store.noteOpenCounts();
    const after = store.stats();
    const newSkins = store.openIds(store.allSkins(after), after).filter((id) => !openBefore.has(id));
    const newMaps = store.openIds(store.MAPS, after).filter((id) => !openBefore.has(`map:${id}`));
    setState('over');
    hideBanner();
    if (newSkins.length || newMaps.length) sfx('right');
    const cupOut = bank <= 0 && !store.isUnlimited();
    const prizes = [
      ...newSkins.map((id) => `<div class="sn-prize"><canvas data-skin="${id}" width="360" height="150"></canvas><b>${W.newSkin}</b><span>${store.skinName(id)}</span></div>`),
      ...newMaps.map((id) => `<div class="sn-prize"><canvas data-map="${id}" width="360" height="150"></canvas><b>${W.newMap}</b><span>${W.map[id]}</span></div>`),
    ].join('');
    showCard(`<h2>${W.over}</h2>
      <ul class="sn-result">
        <li>${fill(W.place, { n: ar(place), all: ar(Math.max(place, world.snakes.filter((s) => !s.boss).length)) })}</li>
        <li>${fill(W.longest, { n: ar(me.maxL) })}</li>
        <li>${fill(W.eaten, { n: ar(me.kills) })}</li>
        <li>${fill(W.rights, { n: ar(roundRights) })}</li>
      </ul>${world.titans && CFG.TITAN_OWN_BEST ? titanBoard() : ''}${prizes}
      ${cupOut ? `<p>${W.cupEmpty}</p>` : ''}
      <div class="sn-btns">${cupOut ? `<a class="sn-main" href="${store.programUrl()}">${W.cupToProgram}</a>` : `<button type="button" class="sn-main" data-again>${W.again}</button>`}<button type="button" data-exit>${W.exit}</button></div>`);
  }
  function drawPrizes() {
    for (const c of root.querySelectorAll('.sn-prize canvas')) {
      const g = c.getContext('2d');
      if (c.dataset.skin) drawSkinPreview(g, c.dataset.skin, time, 180, 75, 2);
      else drawMapPreview(g, c.dataset.map, time, 180, 75, 2);
    }
  }

  // ---------------------------------------------------------------- one question from the program (handshake A)

  function quiz(kind) {
    // (never two questions at once)
    if (closeQuiz) return;
    setState('quiz');
    input.stick = null;
    const box = document.createElement('div');
    box.className = 'sn-quiz';
    // (the single-file copy carries its stand-in question page as text; the real game opens the program's page)
    const doc = store.quizDoc();
    box.innerHTML = `<div class="sn-quiz-bar"><button type="button" data-close>${W.close}</button><span>${W.quizTitle}</span></div>
      <iframe ${doc ? '' : `src="${store.quizUrl()}"`} title="${W.quizTitle}"></iframe><p class="sn-quiz-say" hidden></p>`;
    const frame = box.querySelector('iframe');
    // ⚑ a report button in the bar (js/report.js): it says this screen, the question, what he wrote, the result
    let result;
    let skill = '';
    quietFrame(frame);
    box.querySelector('.sn-quiz-bar').appendChild(reportButton(box, () => ({ screen: kind, title: W.quizTitle, frame, result, skill, map: world.map, length: me.L })));
    if (doc) frame.srcdoc = doc;
    root.querySelector('.sn-play').appendChild(box);
    const say = box.querySelector('.sn-quiz-say');
    let done = false;
    const shut = () => {
      done = true;
      closeQuiz = null;
      window.removeEventListener('message', onMessage);
      box.remove();
    };
    closeQuiz = shut;
    const finish = (ok) => {
      if (done) return;
      shut();
      afterQuiz(kind, ok);
    };
    function onMessage(e) {
      // only the program on this same site may answer; the single-file copy has no site, so there the answer
      // must come from our own frame
      const trusted = doc ? e.source === frame.contentWindow : e.origin === location.origin;
      if (!trusted || !e.data || e.data.type !== 'nr-quiz') return;
      window.removeEventListener('message', onMessage);
      const ok = !!e.data.ok;
      result = ok;
      skill = e.data.skill || '';
      say.textContent = ok ? W.right : W.wrong;
      say.dataset.kind = ok ? 'right' : 'wrong';
      say.hidden = false;
      sfx(ok ? 'right' : 'wrong');
      // (while a report is being written, the question waits for it)
      afterReport(() => finish(ok), 1700);
    }
    window.addEventListener('message', onMessage);
    box.querySelector('[data-close]').addEventListener('click', () => finish(null));
  }

  function afterQuiz(kind, ok) {
    if (destroyed) return;
    if (ok) {
      roundRights += 1;
      store.count('rights');
    }
    // a right answer that makes him longer: he SEES and HEARS it (CFG.GROW_FX)
    const swell = ok && CFG.GROW_FX && (kind === 'oasis' || kind === 'chest' || kind === 'runaway');
    if (swell) {
      me.growT = CFG.GROW_S;
      setTimeout(() => sfx('grow'), 250);
    }
    // a right answer calls his falcon (or keeps it longer)
    const falcon = ok && callFalcon(world);
    // what he gets, each on its own card after the swell (CFG.ONE_AT_A_TIME), never on top of each other
    const cards = [];
    let firstFilm = null;
    if (kind === 'second') {
      if (!ok) return endRound();
      usedSecond = true;
      store.count('revives');
      revive(world, me);
      hideCard();
    } else if (ok && (kind === 'oasis' || kind === 'chest')) {
      // (a chest the tide left gives more than an oasis)
      const n = kind === 'chest' ? rewardGrow(world, me, 50, 0.35, 140) : rewardGrow(world, me);
      float(`+${ar(n)}`, me.x, me.y - 40, kind === 'chest' ? '#ffd23c' : '#9dff8a', 40);
      // the night map: a right answer lights the whole field for a while
      const lit = lightUp(world);
      // one ability, of those not yet full
      // (and one more use of his boss power, at most two waiting)
      if (power && powerLeft < 2) {
        powerLeft += 1;
        renderAbilities();
        cards.push(card(POWER_ICON[power], `+١ ${W.pw[power]}`));
      }
      const free = store.ABILITIES.filter((k) => abilities[k] < store.ABILITY_MAX);
      if (!swell) cards.unshift({ html: W.right, kind: 'good' });
      if (free.length) {
        const won = free[Math.floor(Math.random() * free.length)];
        abilities[won] += 1;
        store.setAbilities(abilities);
        renderAbilities();
        cards.push(card(ICON[won], fill(W.won, { ability: W.ab[won] })));
        // the first time this ability is won: its film, after the cards, before the world moves again
        if (CFG.ABILITY_FILMS && !store.abilityFilmSeen(won) && !params.has('nohints')) firstFilm = won;
      }
      if (lit) cards.push(card(PIC.lit, W.lit));
    } else if (ok && kind === 'runaway') {
      grow(world, me, 60);
      float(`+${ar(60)}`, me.x, me.y - 40, '#ffd23c', 40);
      if (!swell) cards.push({ html: W.right, kind: 'good' });
    } else if (ok === false) {
      cards.push({ html: W.wrong, kind: 'bad' });
    }
    if (falcon) cards.push(card(PIC.falcon, W.falconCome));
    const go = firstFilm ? () => showAbilityFilm(firstFilm, countdown) : countdown;
    if (!CFG.ONE_AT_A_TIME) {
      if (cards.length) showToast(cards.map((c) => c.html.replace(/<i[^>]*>.*?<\/i>/, '')).join('<br>'), 'good', 4);
      return go();
    }
    rewardRun(swell ? CFG.GROW_S : 0.2, cards, go);
  }

  /** «استعدّ… ٣ ، ٢ ، ١», then the world moves again with a short shield. */
  function countdown() {
    aimed = aimed && !!input.stick; // (a finger that came down while the reward cards showed keeps its direction)
    setState('count');
    const el = $('.sn-count');
    el.hidden = false;
    const steps = [W.ready, ar(3), ar(2), ar(1)];
    let i = 0;
    const next = () => {
      if (destroyed) return;
      if (i >= steps.length) {
        el.hidden = true;
        // (a pupil who is pulsing back from a second chance needs no shield on top)
        if (!(me.ghostT > 0)) me.shieldT = Math.max(me.shieldT, 3);
        if (!aimed) me.ta = me.a;
        last = performance.now();
        setState('play');
        return;
      }
      el.textContent = steps[i];
      if (i > 0) sfx('tick');
      i += 1;
      setTimeout(next, i === 1 ? 800 : 620);
    };
    next();
  }

  // ---------------------------------------------------------------- the loop

  function frame(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    const gap = now - last;
    const dt = Math.min(0.1, gap / 1000);
    last = now;
    time += dt;
    if (meter) speedMeter(gap);
    if (state === 'play') {
      steer(dt);
      acc += dt;
      while (acc >= STEP && state === 'play') {
        step(world, STEP);
        acc -= STEP;
        notes();
      }
      if (world.titans && state === 'play') titanTick(dt);
      if (!store.isUnlimited()) {
        bank = Math.max(0, bank - dt * 1000);
        bankUsed += dt * 1000;
        if ((bankSaveIn -= dt) <= 0) {
          bankSaveIn = 1;
          saveBank();
        }
      }
    }
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.text) {
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    if (particles.length) particles = particles.filter((p) => p.life > 0);
    aimCamera(dt);
    // (a hurt head shakes the screen for a moment)
    shakeT = Math.max(0, shakeT - dt);
    // (the growth swell after a right answer plays on the screen's clock, through the 3-2-1 too)
    if (me && me.growT > 0) me.growT = Math.max(0, me.growT - dt);
    const sk = shakeT > 0 ? (16 * shakeT) / cam.z : 0;
    const cx = cam.x;
    const cy = cam.y;
    cam.x += (Math.random() - 0.5) * sk;
    cam.y += (Math.random() - 0.5) * sk;
    // (nothing is drawn under a question: its page covers all, and an old phone needs its strength to open it: 24 Dec)
    if (state !== 'quiz') drawWorld(ctx, world, cam, dpr, { t: time, me, font, kingId: ranking(world)[0]?.id, particles: drawParticles, fight: !!(world.boss && world.boss.snake && world.boss.snake.alive) });
    cam.x = cx;
    cam.y = cy;
    drawStick();
    hud(dt);
    if (state === 'hints') drawHintFilm();
    if (state === 'abfilm') drawAbilityFilm(dt);
    if (state === 'over') drawPrizes();
  }
  function drawStick() {
    const s = input.stick;
    if (!s || state !== 'play') return;
    const r = canvas.getBoundingClientRect();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x - r.left, s.y - r.top, 44, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.arc(s.x - r.left + (s.kx || 0) * 30, s.y - r.top + (s.ky || 0) * 30, 18, 0, TAU);
    ctx.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------------------------------------------------------------- wiring

  function onClick(e) {
    // (a game that was left must never answer a tap again: its screen element lives on for the next game)
    if (destroyed) return undefined;
    const t = e.target.closest('button, a');
    if (!t) return undefined;
    unlock();
    if (t.dataset.ab) return fire(t.dataset.ab);
    if (t.dataset.pw) return firePower();
    if ('pause' in t.dataset) return pause();
    if ('mute' in t.dataset) {
      store.setMuted(!store.isMuted());
      t.classList.toggle('is-off', store.isMuted());
      return undefined;
    }
    if ('resume' in t.dataset) return resume();
    // (the help menu over the pause card: CFG.HELP)
    if ('help' in t.dataset) {
      openHelp(root);
      return undefined;
    }
    if ('start' in t.dataset) {
      store.setHintsSeen();
      hideCard();
      // (the very first round has just shown its hints: no ability film on top of them)
      return begin(false);
    }
    if ('abok' in t.dataset) {
      if (!film) return undefined;
      const then = film.then;
      store.setAbilityFilmSeen(film.kind);
      film = null;
      hideCard();
      return then();
    }
    if ('second' in t.dataset) {
      hideCard();
      return quiz('second');
    }
    if ('end' in t.dataset) return endRound();
    if ('again' in t.dataset) {
      newRound();
      return begin(true);
    }
    if ('exit' in t.dataset) {
      saveStats(false);
      store.noteOpenCounts();
      saveBank();
      return onExit();
    }
    return undefined;
  }
  const boost = $('.sn-boost');
  const boostOn = (e) => {
    e.preventDefault();
    unlock();
    input.boostBtn = true;
    boost.classList.add('on');
  };
  const boostOff = () => {
    input.boostBtn = false;
    boost.classList.remove('on');
  };
  const onHide = () => {
    if (!document.hidden) return;
    pause();
    saveNow();
  };
  window.addEventListener('pagehide', saveNow);

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onHide);
  root.addEventListener('click', onClick);
  boost.addEventListener('pointerdown', boostOn);
  boost.addEventListener('pointerup', boostOff);
  boost.addEventListener('pointerleave', boostOff);
  boost.addEventListener('pointercancel', boostOff);
  $('.sn-mute').classList.toggle('is-off', store.isMuted());

  resize();
  newRound();
  // (for tests only: ?abfilm=magnet|turbo|shield|freeze|double opens that ability's film at once)
  if (store.ABILITIES.includes(params.get('abfilm'))) showAbilityFilm(params.get('abfilm'), () => begin(false));
  else if (store.hintsSeen() || params.has('nohints')) begin(true);
  else showHints();
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      saveNow();
      window.removeEventListener('pagehide', saveNow);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onHide);
      // (the screen element is reused by the next game: without this, the old game's buttons kept working and
      // «أجب» opened two questions on top of each other)
      root.removeEventListener('click', onClick);
      if (closeQuiz) closeQuiz();
      root.innerHTML = '';
    },
    // (for the tests: a look inside)
    peek: () => ({ world, me, state, abilities, tools: { CFG, SKIN_TIER, strewAt, riverPoint, grow, solidsOf, ridgesOf, hillAt, usePower, radiusOf, callFalcon } }),
  };
}
