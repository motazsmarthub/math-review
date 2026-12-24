// Number Snake standing alone: the start screen (the game playing itself behind the title), the two shelves
// (skins and maps, every one shown from day one with what opens it), and the game.
import { CFG, makeWorld, step, ranking, radiusOf } from './rules.js';
import { drawWorld, drawSkinPreview } from './art.js';
import { drawMapPreview } from './maps.js';
import { W, ar, fill, minutesText } from './words.js';
import * as store from './store.js';
import { openHelp } from './help.js';
import { reportButton, quietFrame, afterReport, flushReports } from './report.js';
import { mountGame, POWER_ICON } from './game.js';
import { powerFilm } from './film.js';
import { play as sfx, unlock } from './sound.js';

const screen = document.getElementById('screen');
// (CFG.POLISH: the polished look, css/snake.css "THE POLISH"; the canvas text takes the same font, so it is set first)
document.body.classList.toggle('sn-polish', !!CFG.POLISH);
if (CFG.POLISH && document.fonts) document.fonts.load('800 20px "Baloo Bhaijaan 2"', 'ثعبان ١٢٣').catch(() => {});
const font = getComputedStyle(document.body).fontFamily;
const dpr = Math.min(2, window.devicePixelRatio || 1);
let current = null;
let stopAttract = null;

/** The game playing itself, silent, behind the title: ten computer snakes, the camera on the longest. */
function startAttract(canvas) {
  const ids = store.SKINS.map((s) => s.id);
  const world = makeWorld({ seed: Date.now() % 1e9, map: store.chosen('map'), attract: true, botSkins: ids, names: W.rivals, grade: store.grade() });
  world.nextEventAt = 1e9;
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0, z: 1, W: 1, H: 1 };
  let raf = 0;
  let last = performance.now();
  let time = 0;
  let acc = 0;
  let follow = world.snakes[0];
  let followT = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    acc += dt;
    while (acc >= 1 / 60) {
      step(world, 1 / 60);
      acc -= 1 / 60;
    }
    world.notes = [];
    if ((followT -= dt) <= 0 || !follow.alive) {
      follow = ranking(world).find((s) => s.alive) || follow;
      followT = 9;
    }
    const r = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    }
    cam.W = r.width;
    cam.H = r.height;
    cam.z = Math.min(cam.W, cam.H) / (640 + 12 * (radiusOf(follow.L) - 12));
    cam.x += (follow.x - cam.x) * Math.min(1, dt * 3);
    cam.y += (follow.y - cam.y) * Math.min(1, dt * 3);
    drawWorld(ctx, world, cam, dpr, { t: time, me: null, font, kingId: ranking(world)[0]?.id });
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

function showStart() {
  document.body.dataset.snake = 'menu';
  if (current) current.destroy();
  current = null;
  stopAttract?.();
  const s = store.stats();
  const unlimited = store.isUnlimited();
  const bank = unlimited ? store.PLAY_FULL : store.getPlayBank();
  const words = W.title.split(' ');
  screen.innerHTML = `
    <div class="sn-start">
      <canvas class="sn-attract" aria-hidden="true"></canvas>
      <div class="sn-shade" aria-hidden="true"></div>
      <div class="sn-start-in">
        <h1 class="sn-title">${words.map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ')}</h1>
        <p class="sn-sub">${W.sub}</p>
        <div class="sn-cupline${bank <= 0 ? ' is-empty' : ''}" style="--level:${bank / store.PLAY_FULL}"><i class="sn-glass"><b></b></i><span>${W.cupLabel}: <strong>${unlimited ? `♾️ ${W.cupUnlimited}` : minutesText(bank)}</strong></span></div>
        ${
          bank <= 0
            ? `<p class="sn-refill">${W.cupEmpty}</p><a class="sn-playbtn" href="${store.programUrl()}">${W.cupToProgram}</a>`
            : `<button type="button" class="sn-playbtn" data-play><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg><span>${W.play}</span></button>`
        }
        <div class="sn-shelves">
          <button type="button" data-shelf="skin"><canvas data-mini="skin" width="200" height="90"></canvas><span>${W.skins}</span><em>${fill(W.of, { a: ar(store.openIds(store.allSkins(s), s).length), b: ar(store.allSkins(s).length) })}</em></button>
          <button type="button" data-shelf="map"><canvas data-mini="map" width="200" height="90"></canvas><span>${W.maps}</span><em>${fill(W.of, { a: ar(store.openIds(store.MAPS, s).length), b: ar(store.MAPS.length) })}</em></button>
        </div>
        ${CFG.POWERS ? `<button type="button" class="sn-powers-btn" data-powers><span>${Object.values(store.POWER_OF).map((k) => POWER_ICON[k]).join(' ')}</span><b>${W.powers}</b><em>${fill(W.of, { a: ar(Object.values(store.POWER_OF).filter(store.hasPower).length), b: ar(5) })}</em></button>` : ''}
        ${CFG.GIANTS && bank > 0 ? `<button type="button" class="sn-titans-btn sn-giants-btn" data-giants><i aria-hidden="true"><b></b><b></b></i><span><b>${W.giants}</b><em>${W.giantsSub}</em>${store.giantsBest() > CFG.MAXLEN ? `<em class="sn-titans-best">${fill(W.giantBest, { n: ar(store.giantsBest()) })}</em>` : ''}</span></button>` : ''}
        ${CFG.TITANS && bank > 0 ? `<button type="button" class="sn-titans-btn" data-titans><i aria-hidden="true"><b></b><b></b></i><span><b>${W.titans}</b><em>${W.titansSub}</em>${store.titansBest().rank > 0 ? `<em class="sn-titans-best">${fill(W.titanBest, { rank: W.ranks[store.titansBest().rank] })}</em>` : ''}</span></button>` : ''}
        ${CFG.HELP ? `<button type="button" class="sn-help-btn" data-help><b aria-hidden="true">؟</b>${W.helpBtn}</button>` : ''}
        ${s.best > 10 ? `<p class="sn-best">${fill(W.best, { n: ar(s.best) })}</p>` : ''}
      </div>
    </div>`;
  try {
    stopAttract = startAttract(screen.querySelector('.sn-attract'));
  } catch {
    // no picture behind the title: the start screen still works
    stopAttract = null;
  }
  drawSkinPreview(screen.querySelector('[data-mini="skin"]').getContext('2d'), store.chosen('skin'), 0.6, 100, 45, 2);
  drawMapPreview(screen.querySelector('[data-mini="map"]').getContext('2d'), store.chosen('map'), 0, 100, 45, 2);
  screen.querySelector('[data-play]')?.addEventListener('click', () => {
    unlock();
    sfx('tap');
    play();
  });
  for (const b of screen.querySelectorAll('[data-shelf]')) b.addEventListener('click', () => openShelf(b.dataset.shelf));
  screen.querySelector('[data-titans]')?.addEventListener('click', () => {
    unlock();
    sfx('tap');
    play(true);
  });
  screen.querySelector('[data-giants]')?.addEventListener('click', () => {
    unlock();
    sfx('tap');
    play(false, true);
  });
  screen.querySelector('[data-help]')?.addEventListener('click', () => {
    unlock();
    sfx('tap');
    openHelp(screen);
  });
  screen.querySelector('[data-powers]')?.addEventListener('click', () => {
    unlock();
    sfx('tap');
    openPowers();
  });
}

/**
 * The bosses' powers (his wish, 15 Dec, DESIGN §22). Each map's boss has one. Beating that boss opens its exam;
 * passing the exam (POWER_EXAM_PASS of POWER_EXAM_N questions from the program) wins the power for good. A won
 * power is chosen here and taken into every round as a gold button.
 */
function openPowers() {
  const box = document.createElement('div');
  box.className = 'sn-shelf sn-powers';
  const mine = store.chosenPower();
  box.innerHTML = `
    <div class="sn-shelf-in">
      <div class="sn-shelf-bar"><button type="button" data-close>${W.close}</button><b>${W.powers}</b></div>
      <div class="sn-pw-list">${Object.entries(store.POWER_OF)
        .map(([map, k]) => {
          const won = store.hasPower(k);
          const beaten = store.bossCount(map) > 0 || store.testParams().has('open');
          const state = won ? (mine === k ? 'is-mine' : 'is-won') : beaten ? 'is-ready' : 'is-locked';
          // (a won power: choose it, or watch it again, alive)
          const act = won
            ? `<button type="button" class="sn-main${mine === k ? ' is-mine' : ''}" data-pick="${k}" ${mine === k ? 'disabled' : ''}>${mine === k ? W.chosen : W.choose}</button><button type="button" class="sn-pw-watch" data-watch="${k}" aria-label="${W.pw[k]}">▶</button>`
            : beaten
              ? `<p class="sn-pw-rule">${fill(W.examRule, { n: ar(store.POWER_EXAM_N), k: ar(store.POWER_EXAM_PASS) })}</p><button type="button" class="sn-main" data-exam="${k}">${W.examStart}</button>`
              : `<p class="sn-pw-rule"><i class="sn-lock"></i> ${fill(W.powerLocked, { map: W.map[map] })}</p>`;
          return `<div class="sn-pw-card ${state}"><span class="sn-pw-icon">${POWER_ICON[k]}</span><div><b>${W.pw[k]}</b><small>${W.map[map]}</small><p>${W.pwSay[k]}</p>${act}</div></div>`;
        })
        .join('')}</div>
    </div>`;
  screen.querySelector('.sn-start').appendChild(box);
  document.body.dataset.snake = 'shelf';
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    sfx('tap');
    if ('close' in b.dataset) {
      box.remove();
      showStart();
    } else if (b.dataset.pick) {
      store.choosePower(b.dataset.pick);
      sfx('ability');
      box.remove();
      openPowers();
    } else if (b.dataset.watch) powerReveal(b.dataset.watch, false, () => {});
    else if (b.dataset.exam) powerExam(b.dataset.exam, () => {
      box.remove();
      openPowers();
    });
  });
}

/**
 * A boss power shown as the prize it is (his wish, 15 Dec): gold rays turning behind it, its icon, its name, and
 * the power itself playing in a little live world (film.js), again and again, on the land of the boss it came
 * from. `fresh` = just won (the winning line and the fanfare); otherwise watched again from its card.
 */
function powerReveal(kind, fresh, done) {
  const map = Object.keys(store.POWER_OF).find((m) => store.POWER_OF[m] === kind) || 'desert';
  const box = document.createElement('div');
  box.className = 'sn-reveal';
  box.innerHTML = `<div class="sn-reveal-rays"></div>
    <div class="sn-reveal-in">
      <span class="sn-reveal-icon">${POWER_ICON[kind]}</span>
      <h2>${fresh ? fill(W.examWin, { power: W.pw[kind] }) : W.pw[kind]}</h2>
      <canvas class="sn-reveal-film" width="560" height="320"></canvas>
      <p>${W.pwSay[kind]}</p>
      <button type="button" class="sn-main" data-close>${W.close}</button>
    </div>`;
  screen.appendChild(box);
  const stop = powerFilm(box.querySelector('canvas'), kind, { map, skin: store.chosen('skin'), font: getComputedStyle(document.body).fontFamily });
  if (fresh) {
    sfx('king');
    setTimeout(() => sfx('grow'), 650);
    if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.([60, 40, 60, 40, 160]);
  }
  const close = () => {
    stop();
    box.remove();
  };
  box.querySelector('[data-close]').addEventListener('click', () => {
    sfx('tap');
    close();
    done();
  });
  return close;
}
// (for the demo film only: check/demo.js shows the reveal of a power without an exam)
window.__powerReveal = (kind) => powerReveal(kind, false, () => {});

/** The power's exam: the program's questions one after another in a frame; enough right wins the power. */
function powerExam(kind, done) {
  const N = store.POWER_EXAM_N;
  const PASS = store.POWER_EXAM_PASS;
  let n = 0;
  let rights = 0;
  const box = document.createElement('div');
  box.className = 'sn-quiz sn-exam';
  box.innerHTML = `<div class="sn-quiz-bar"><button type="button" data-close>${W.close}</button><span>${W.powerExam} · ${W.pw[kind]}</span><em class="sn-exam-n"></em></div>
    <div class="sn-exam-dots">${Array.from({ length: N }, () => '<i></i>').join('')}</div>
    <div class="sn-exam-frame"></div><p class="sn-quiz-say" hidden></p>`;
  screen.appendChild(box);
  const say = box.querySelector('.sn-quiz-say');
  const doc = store.quizDoc();
  let frame = null;
  // ⚑ a report button in the bar (js/report.js): which power, which question, what he wrote, its result
  let shown = null;
  let qNo = 0;
  let result;
  let skill = '';
  box.querySelector('.sn-quiz-bar').appendChild(reportButton(box, () => ({ screen: 'exam', title: `${W.powerExam} · ${W.pw[kind]}`, n: `power ${kind} · question ${qNo} of ${N} · ${rights} right so far`, frame: shown, result, skill })));
  const shut = () => {
    window.removeEventListener('message', onMessage);
    box.remove();
  };
  function ask() {
    // (a new frame for every question: the program gives a fresh one each time its page opens)
    box.querySelector('.sn-exam-n').textContent = fill(W.examQ, { a: ar(n + 1), b: ar(N) });
    const holder = box.querySelector('.sn-exam-frame');
    holder.innerHTML = `<iframe ${doc ? '' : `src="${store.quizUrl()}"`} title="${W.powerExam}"></iframe>`;
    frame = holder.querySelector('iframe');
    shown = frame;
    qNo = n + 1;
    result = undefined;
    skill = '';
    quietFrame(frame);
    if (doc) frame.srcdoc = doc;
    say.hidden = true;
  }
  function end() {
    const won = rights >= PASS;
    say.hidden = true;
    if (won) {
      // a won power is a prize: it is shown alive, in its own moment (powerReveal), not as a line of text
      store.winPower(kind);
      shut();
      powerReveal(kind, true, done);
      return;
    }
    sfx(won ? 'king' : 'wrong');
    box.querySelector('.sn-exam-frame').innerHTML = `<div class="sn-exam-end ${won ? 'is-won' : ''}"><span>${POWER_ICON[kind]}</span><p>${won ? fill(W.examWin, { power: W.pw[kind] }) : fill(W.examFail, { a: ar(rights), b: ar(N), k: ar(PASS) })}</p><button type="button" class="sn-main" data-close>${W.close}</button></div>`;
    box.querySelector('.sn-exam-end [data-close]').addEventListener('click', () => {
      shut();
      done();
    });
  }
  function onMessage(e) {
    if (!frame) return;
    const trusted = doc ? e.source === frame.contentWindow : e.origin === location.origin;
    if (!trusted || !e.data || e.data.type !== 'nr-quiz') return;
    frame = null;
    const ok = !!e.data.ok;
    result = ok;
    skill = e.data.skill || '';
    if (ok) {
      rights++;
      store.count('rights');
    }
    box.querySelectorAll('.sn-exam-dots i')[n].className = ok ? 'is-right' : 'is-wrong';
    n++;
    say.textContent = ok ? W.right : W.wrong;
    say.dataset.kind = ok ? 'right' : 'wrong';
    say.hidden = false;
    sfx(ok ? 'right' : 'wrong');
    // (it stops as soon as the result is sure either way)
    const sure = rights >= PASS || rights + (N - n) < PASS;
    // (while a report is being written, the next question waits for it)
    afterReport(() => (sure || n >= N ? end() : ask()), 1500);
  }
  window.addEventListener('message', onMessage);
  box.querySelector('.sn-quiz-bar [data-close]').addEventListener('click', () => {
    shut();
    done();
  });
  ask();
}

/** (../guest-limit.js) the guest's taste is over: the game really stops: no sound, no clock, no play time used. */
window.__gameStop = () => {
  stopAttract?.();
  stopAttract = null;
  current?.destroy();
  current = null;
};

function play(titans = false, giants = false) {
  stopAttract?.();
  stopAttract = null;
  current = mountGame(screen, { onExit: showStart, titans, giants });
  // (a door for the checks: the running game can be looked at from the console)
  window.__snake = current;
}

/**
 * A shelf: every skin (or map) is here from day one. A locked one is dark, with what opens it and how far the
 * pupil has come. Tapping any of them shows it big and moving at the top.
 */
function openShelf(kind) {
  unlock();
  const s = store.stats();
  const list = kind === 'map' ? store.MAPS : store.allSkins(s);
  const nameOf = (id) => (kind === 'map' ? W.map[id] : store.skinName(id));
  let shown = store.chosen(kind);
  const box = document.createElement('div');
  box.className = 'sn-shelf';
  box.innerHTML = `
    <div class="sn-shelf-in">
      <div class="sn-shelf-bar"><button type="button" data-close>${W.close}</button><b>${kind === 'map' ? W.maps : W.skins}</b></div>
      <div class="sn-show">
        <canvas width="640" height="260"></canvas>
        <h3></h3>
        <p class="sn-twist"></p>
        <p class="sn-cond"></p>
      </div>
      <div class="sn-tiles">${list
        .map((x) => {
          const [have, target] = x.need(s);
          const open = store.isOpen(x, s);
          const progress = open ? '' : x.percent ? `${ar(have)}٪` : fill(W.of, { a: ar(Math.min(have, target)), b: ar(target) });
          return `<button type="button" data-id="${x.id}" class="${open ? 'is-open' : 'is-locked'}${x.maths ? ' is-maths' : ''}${x.fine ? ' is-fine' : ''}"><canvas width="240" height="110"></canvas><span>${nameOf(x.id)}</span>${open ? '' : `<em><i class="sn-lock"></i>${progress}</em>`}</button>`;
        })
        .join('')}</div>
      <div class="sn-pick">
        <canvas width="200" height="90"></canvas>
        <div><b></b><span></span></div>
        <button type="button" class="sn-main" data-choose></button>
      </div>
    </div>`;
  screen.querySelector('.sn-start').appendChild(box);
  // (the shelf has its own way back to the game's first screen; the way back to the program would sit on the
  // big picture, so it waits on the first screen)
  document.body.dataset.snake = 'shelf';
  const big = box.querySelector('.sn-show canvas').getContext('2d');
  const draw = kind === 'map' ? drawMapPreview : drawSkinPreview;
  for (const b of box.querySelectorAll('.sn-tiles button')) {
    // (a locked finer skin is only dimmed a little: it should be wanted)
    const locked = b.classList.contains('is-locked');
    draw(b.querySelector('canvas').getContext('2d'), b.dataset.id, 0.8, 120, 55, 2, locked && b.classList.contains('is-fine') ? 0.38 : locked);
  }
  function show(id) {
    shown = id;
    const item = list.find((x) => x.id === id);
    const [have, target] = item.need(s);
    const open = store.isOpen(item, s);
    box.querySelector('.sn-show').classList.toggle('is-fine', !!item.fine);
    box.querySelector('h3').textContent = nameOf(id);
    box.querySelector('.sn-twist').textContent = kind === 'map' ? W.mapTwist[id] : '';
    box.querySelector('.sn-twist').hidden = kind !== 'map';
    const cond = box.querySelector('.sn-cond');
    cond.innerHTML = open ? '' : `<i class="sn-lock"></i> ${item.cond()} <b>${item.percent ? `${ar(have)}٪` : fill(W.of, { a: ar(Math.min(have, target)), b: ar(target) })}</b>`;
    cond.hidden = open;
    // His note (15 Dec): in the long list it was not clear that a tap had picked anything. So three things are
    // told apart at a glance, on the tile itself and in a bar that never leaves the bottom of the window:
    //   MINE (green frame, a green tag with a tick) / LOOKING AT (broken purple ring) / LOCKED (dark).
    // The button to make the one I am looking at mine is in that bar, so it is always under the thumb.
    const mineId = store.chosen(kind);
    const mine = mineId === id;
    for (const btn of box.querySelectorAll('[data-choose]')) {
      btn.hidden = !open;
      btn.textContent = mine ? W.chosen : W.choose;
      btn.disabled = mine;
      btn.classList.toggle('is-mine', mine);
    }
    const bar = box.querySelector('.sn-pick');
    bar.classList.toggle('is-mine', mine);
    bar.classList.toggle('is-locked', !open);
    bar.classList.toggle('is-fine', !!item.fine);
    bar.querySelector('b').textContent = nameOf(id);
    bar.querySelector('span').innerHTML = open ? '' : `<i class="sn-lock"></i> ${item.cond()}`;
    for (const b of box.querySelectorAll('.sn-tiles button')) {
      b.classList.toggle('is-shown', b.dataset.id === id);
      b.classList.toggle('is-mine', b.dataset.id === mineId);
      b.dataset.mine = W.chosen;
    }
  }
  const small = box.querySelector('.sn-pick canvas').getContext('2d');
  let raf = 0;
  const t0 = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    draw(big, shown, (now - t0) / 1000, 320, 130, 2, false);
    draw(small, shown, (now - t0) / 1000, 100, 45, 2, false);
  };
  raf = requestAnimationFrame(loop);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    sfx('tap');
    if ('close' in b.dataset) {
      cancelAnimationFrame(raf);
      box.remove();
      showStart();
    } else if ('choose' in b.dataset) {
      store.choose(kind, shown);
      show(shown);
      // (it is seen to happen: the tile jumps and takes the green tag)
      sfx('ability');
      const tile = box.querySelector(`.sn-tiles button[data-id="${shown}"]`);
      if (tile) {
        tile.classList.remove('is-pop');
        void tile.offsetWidth;
        tile.classList.add('is-pop');
      }
    } else if (b.dataset.id) show(b.dataset.id);
  });
  show(shown);
}

showStart();
// (reports a pupil could not send before go by themselves: js/report.js)
flushReports();
